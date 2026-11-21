import React from 'react';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  emptyTitle = 'No records found',
  emptyMessage = 'There are no items matching your criteria.',
  emptyAction,
  isLoading = false,
  className = '',
}) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-warmgrey-200 bg-white shadow-sm ${className}`}>
      <table className="min-w-full divide-y divide-warmgrey-200 text-left text-sm">
        <thead className="bg-sand-50/80 text-charcoal-700 font-semibold">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={col.key || idx}
                scope="col"
                className={`px-4 py-3 text-xs uppercase tracking-wider font-semibold ${
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left'
                } ${col.headerClassName || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-warmgrey-100 bg-white">
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center text-muted-400">
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-ocean-600 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-ocean-600 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-ocean-600 animate-bounce [animation-delay:0.4s]" />
                  <span className="text-xs text-muted-500 font-medium ml-2">Loading data...</span>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-10">
                <EmptyState
                  title={emptyTitle}
                  description={emptyMessage}
                  action={emptyAction}
                />
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row[keyField] || rowIdx}
                className="hover:bg-sand-50/40 transition-colors duration-100"
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={col.key || colIdx}
                    className={`px-4 py-3.5 whitespace-nowrap text-sm text-charcoal-800 ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row, rowIdx) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

